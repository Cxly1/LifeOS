// LifeOS - Moodle API Service
// Real integration with Moodle LMS

class MoodleAPI {
    constructor() {
        this.baseUrl = null;
        this.token = null;
        this.userId = null;
        this.proxyUrl = 'http://localhost:3001/proxy';
        this.useProxy = true; // Use proxy to avoid CORS
    }

    /**
     * Configure the Moodle connection
     */
    configure(url, token, userId = null) {
        // Normalize URL
        this.baseUrl = url.replace(/\/$/, '');
        this.token = token;
        this.userId = userId;
    }

    /**
     * Check if proxy server is running
     */
    async checkProxy() {
        try {
            const response = await fetch('http://localhost:3001/health', { 
                method: 'GET',
                signal: AbortSignal.timeout(2000)
            });
            return response.ok;
        } catch {
            return false;
        }
    }

    /**
     * Make API call to Moodle Web Services
     */
    async call(wsfunction, params = {}) {
        if (!this.baseUrl || !this.token) {
            throw new Error('Moodle API not configured');
        }

        const targetUrl = `${this.baseUrl}/webservice/rest/server.php`;
        
        const formData = new URLSearchParams({
            wstoken: this.token,
            wsfunction: wsfunction,
            moodlewsrestformat: 'json',
            ...params
        });

        try {
            let response;
            
            if (this.useProxy) {
                // Check if proxy is available
                const proxyAvailable = await this.checkProxy();
                
                if (!proxyAvailable) {
                    throw new Error('PROXY_NOT_RUNNING');
                }
                
                // Use proxy to avoid CORS
                const proxyTarget = `${this.proxyUrl}?url=${encodeURIComponent(targetUrl)}`;
                response = await fetch(proxyTarget, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: formData.toString()
                });
            } else {
                // Direct call (will fail with CORS on most browsers)
                response = await fetch(targetUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: formData.toString()
                });
            }

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const data = await response.json();
            
            // Check for Moodle errors
            if (data.exception) {
                throw new Error(`Moodle error: ${data.message || data.exception}`);
            }
            
            if (data.errorcode) {
                throw new Error(`Moodle error: ${data.message || data.errorcode}`);
            }

            return data;
        } catch (error) {
            console.error('Moodle API error:', error);
            throw error;
        }
    }

    /**
     * Test connection and get site info
     */
    async getSiteInfo() {
        return await this.call('core_webservice_get_site_info');
    }

    /**
     * Get user's enrolled courses
     */
    async getCourses(userId = null) {
        const uid = userId || this.userId;
        if (!uid) {
            // First get user info to get the ID
            const siteInfo = await this.getSiteInfo();
            this.userId = siteInfo.userid;
        }
        
        return await this.call('core_enrol_get_users_courses', {
            userid: this.userId
        });
    }

    /**
     * Get assignments for all courses or specific course
     */
    async getAssignments(courseIds = []) {
        const params = {};
        if (courseIds.length > 0) {
            courseIds.forEach((id, index) => {
                params[`courseids[${index}]`] = id;
            });
        }
        
        return await this.call('mod_assign_get_assignments', params);
    }

    /**
     * Get upcoming calendar events (deadlines, etc.)
     */
    async getUpcomingEvents(limit = 20) {
        return await this.call('core_calendar_get_calendar_upcoming_view', {
            courseid: 0,
            categoryid: 0
        });
    }

    /**
     * Get calendar events by time range
     */
    async getCalendarEvents(timestart, timeend) {
        return await this.call('core_calendar_get_calendar_events', {
            'events[timestart]': timestart,
            'events[timeend]': timeend
        });
    }

    /**
     * Get user grades
     */
    async getGrades(courseId) {
        return await this.call('gradereport_user_get_grade_items', {
            courseid: courseId,
            userid: this.userId
        });
    }

    /**
     * Get course contents (activities, resources)
     */
    async getCourseContents(courseId) {
        return await this.call('core_course_get_contents', {
            courseid: courseId
        });
    }

    /**
     * Get submission status for an assignment
     */
    async getSubmissionStatus(assignmentId) {
        try {
            const result = await this.call('mod_assign_get_submission_status', {
                assignid: assignmentId
            });
            return result;
        } catch (e) {
            console.log('Could not get submission status:', e.message);
            return null;
        }
    }

    /**
     * Get all pending tasks (assignments with due dates) - INCLUDING OVERDUE
     * Now checks submission status to know if already submitted
     */
    async getPendingTasks() {
        const tasks = [];
        
        try {
            // Get enrolled courses
            const courses = await this.getCourses();
            
            if (!courses || courses.length === 0) {
                return tasks;
            }

            // Get assignments for all courses
            const courseIds = courses.map(c => c.id);
            const assignmentsData = await this.getAssignments(courseIds);
            
            if (assignmentsData && assignmentsData.courses) {
                const now = Math.floor(Date.now() / 1000);
                
                for (const course of assignmentsData.courses) {
                    for (const assignment of course.assignments || []) {
                        // Include assignments with due dates (including overdue up to 60 days)
                        if (assignment.duedate && assignment.duedate > now - (60 * 24 * 60 * 60)) {
                            const dueDate = new Date(assignment.duedate * 1000);
                            const isPastDue = assignment.duedate < now;
                            const isUrgent = !isPastDue && (assignment.duedate - now < (2 * 24 * 60 * 60));
                            
                            // Check submission status
                            let submitted = false;
                            let graded = false;
                            let submissionStatus = 'new';
                            
                            try {
                                const status = await this.getSubmissionStatus(assignment.id);
                                if (status?.lastattempt?.submission) {
                                    const sub = status.lastattempt.submission;
                                    submissionStatus = sub.status; // 'new', 'draft', 'submitted'
                                    submitted = sub.status === 'submitted';
                                }
                                if (status?.lastattempt?.grading?.grade !== null && status?.lastattempt?.grading?.grade !== undefined) {
                                    graded = true;
                                }
                            } catch (e) {
                                // If we can't get status, assume not submitted
                            }
                            
                            // Only mark as overdue if past due AND not submitted
                            const isOverdue = isPastDue && !submitted;
                            
                            tasks.push({
                                id: assignment.id,
                                cmid: assignment.cmid,
                                name: assignment.name,
                                course: course.fullname || course.shortname,
                                courseId: course.id,
                                dueDate: dueDate.toISOString(),
                                dueTimestamp: assignment.duedate,
                                description: assignment.intro || '',
                                urgent: isUrgent,
                                overdue: isOverdue,
                                submitted: submitted,
                                graded: graded,
                                submissionStatus: submissionStatus,
                                completed: submitted || graded,
                                type: 'assignment',
                                url: `${this.baseUrl}/mod/assign/view.php?id=${assignment.cmid}`,
                                maxGrade: assignment.grade,
                                allowSubmissionsFrom: assignment.allowsubmissionsfromdate,
                                cutoffDate: assignment.cutoffdate
                            });
                        }
                    }
                }
            }

            // Also try to get upcoming events
            try {
                const upcomingEvents = await this.getUpcomingEvents();
                if (upcomingEvents && upcomingEvents.events) {
                    const now = Math.floor(Date.now() / 1000);
                    
                    for (const event of upcomingEvents.events) {
                        // Only add events that aren't already in tasks
                        if (event.timestart && !tasks.find(t => t.name === event.name)) {
                            const dueDate = new Date(event.timestart * 1000);
                            const isUrgent = event.timestart - now < (2 * 24 * 60 * 60);
                            
                            tasks.push({
                                id: `event_${event.id}`,
                                name: event.name,
                                course: event.course?.fullname || event.coursefullname || 'General',
                                courseId: event.courseid,
                                dueDate: dueDate.toISOString(),
                                dueTimestamp: event.timestart,
                                description: event.description || '',
                                urgent: isUrgent,
                                completed: false,
                                type: event.eventtype || 'event',
                                url: event.url || null
                            });
                        }
                    }
                }
            } catch (e) {
                console.warn('Could not fetch upcoming events:', e);
            }

            // Sort by due date
            tasks.sort((a, b) => a.dueTimestamp - b.dueTimestamp);
            
            return tasks;
        } catch (error) {
            console.error('Error fetching pending tasks:', error);
            throw error;
        }
    }

    /**
     * Full connection test and data fetch
     */
    async connect(url, token, user) {
        this.configure(url, token);
        
        // Test connection
        const siteInfo = await this.getSiteInfo();
        
        if (!siteInfo || !siteInfo.userid) {
            throw new Error('No se pudo obtener información del usuario');
        }
        
        this.userId = siteInfo.userid;
        
        return {
            success: true,
            siteInfo: {
                sitename: siteInfo.sitename,
                username: siteInfo.username,
                fullname: siteInfo.fullname,
                userid: siteInfo.userid,
                siteurl: siteInfo.siteurl
            }
        };
    }

    /**
     * Login with username and password to get a token
     */
    async loginWithCredentials(url, username, password) {
        const baseUrl = url.replace(/\/$/, '');
        
        // Try different service names
        const services = ['moodle_mobile_app', 'local_mobile', 'mod_assign'];
        
        for (const service of services) {
            try {
                const loginUrl = `${baseUrl}/login/token.php`;
                const formData = new URLSearchParams({
                    username: username,
                    password: password,
                    service: service
                });

                let response;
                
                if (this.useProxy) {
                    const proxyAvailable = await this.checkProxy();
                    if (!proxyAvailable) {
                        throw new Error('PROXY_NOT_RUNNING');
                    }
                    
                    const proxyTarget = `${this.proxyUrl}?url=${encodeURIComponent(loginUrl)}`;
                    response = await fetch(proxyTarget, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: formData.toString()
                    });
                } else {
                    response = await fetch(loginUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: formData.toString()
                    });
                }

                const data = await response.json();
                
                if (data.token) {
                    console.log(`Got token using service: ${service}`);
                    return {
                        success: true,
                        token: data.token,
                        service: service
                    };
                }
                
                if (data.error) {
                    console.log(`Service ${service} error:`, data.error);
                }
            } catch (e) {
                console.log(`Service ${service} failed:`, e.message);
            }
        }
        
        throw new Error('No se pudo obtener token. Verifica tu usuario y contraseña.');
    }

    /**
     * Connect using username and password
     */
    async connectWithPassword(url, username, password) {
        // First, try to get a token
        const loginResult = await this.loginWithCredentials(url, username, password);
        
        if (!loginResult.success || !loginResult.token) {
            throw new Error('No se pudo autenticar');
        }
        
        // Configure with the new token
        this.configure(url, loginResult.token);
        
        // Get site info
        const siteInfo = await this.getSiteInfo();
        this.userId = siteInfo.userid;
        
        return {
            success: true,
            token: loginResult.token,
            siteInfo: {
                sitename: siteInfo.sitename,
                username: siteInfo.username,
                fullname: siteInfo.fullname,
                userid: siteInfo.userid,
                siteurl: siteInfo.siteurl
            }
        };
    }
}

// Export singleton instance
export const moodleApi = new MoodleAPI();
export default moodleApi;
